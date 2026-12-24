/** Räume der freien Aufträge, zweiter Teil: Kristallgrotte, Sudhaus, Nachtkapelle, Turnierplatz, Rund der Zuhörer, Dächer, Laternengang. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { G, SOLID, at, box, crescent, hall, join, mass, ngon, oval, plant, star, type Drawn, type Hall } from './citadel_halls';

const DARK = { light: false } as const, FLAT = { collide: 0 } as const;

// ------------------------------------------------------------ Die dunklen Kristalle
/** Kristallwuchs: ein Riese, umringt von kleineren; `blue` für Adern, die noch Licht halten */
const druse = (h: Hall, x: number, z: number, k: number, blue = false) => { const kind: PropKind = blue ? 'crystal_blue' : 'crystal_violet'; if (!h.put(kind, x, z, 0.4, { scale: k })) return; h.put(kind, x + k * 0.95, z + 0.7, 1.2, { scale: k * 0.55, ...DARK }); h.put(kind, x - k * 0.9, z + 0.5, 2.4, { scale: k * 0.45, ...DARK, variant: 1 }); };
const cave = (name: string, r: number, form: Parameters<typeof hall>[3]['form'], dress: (h: Hall) => void, mark?: [number, number, number?], ground: number = G.dirt) => hall(name, r, r, { ground, rough: 1.8, form: form!, ...(mark ? { mark } : {}), floor(h) { h.disc(G.moss, r * 0.5, 2, 2, 1.8); if (mark) h.disc(G.corrupted, 5, mark[0], mark[1], 1.6); }, dress });
const crystals: Drawn = {
  look: { land: SOLID.cliff, half: 3, way: G.dirt, trail: G.corrupted, wayside(s, _l, i, side, half) { if (i % 2 === (side > 0 ? 0 : 1)) s.put('crystal_violet', side * (half - 0.5), 0, i, { scale: 0.7, ...(i % 3 ? DARK : {}) }); } },
  rooms: {
    S: cave('Felsspalt', 10, () => oval(8, 11), (h) => { h.put('lantern', -4.6, -5); h.put('sled', 4, -6, 0.4); druse(h, -5, 2.6, 0.9); }),
    A: cave('Die singende Druse', 14, () => star(5, 18, 11, 0.6), (h) => { druse(h, -7.4, -7.6, 2.3); druse(h, 5.6, -8.4, 1.7); druse(h, -9.6, 3.4, 1.2); h.put('rock_large', 9.4, -2.4, 0, { scale: 0.8 }); h.put('bones', 6, 6.4); }, [-1.6, -8, 0]),
    B: cave('Schacht der Kristallgräber', 10, () => oval(11, 9), (h) => { h.put('prop_beam', -5.4, -5.4, 0.6); h.put('prop_beam', 2, -6.8, 0); h.put('cart', 5.6, -3.6, -0.5); h.put('dug_earth', -7, 1.6); h.put('lantern', -1.8, -6.6); druse(h, 6.4, 3.6, 0.8, true); }),
    C: cave('Der Spiegelgang', 14, () => join(at(box(17, 7), 0, 0, 0.5), oval(9, 10)), (h) => { h.put('blind_mirror', -8, -4.8, 0.7, { scale: 1.2 }); h.put('blind_mirror', 5.4, -8, -0.4, { scale: 1.2 }); h.put('blind_mirror', 11.4, -4.4, -1, { scale: 1.1 }); druse(h, -4.4, -7.4, 1.4, true); druse(h, -11.6, 3, 1.5); druse(h, 9, 3.8, 1); }, [1, -6.6, 0], G.tile),
    D: cave('Der verschluckte Saal', 14, () => star(7, 17, 12, 0), (h) => { h.put('pillar', -9, -5.4, 0, { scale: 1.1 }); h.put('pillar_broken', 7.6, -8, 0.4); h.put('arch_broken', -4, -10.4, 0.2); druse(h, 3, -10.6, 2.4); druse(h, -10.8, 1.6, 1.8); druse(h, 10, 1, 1.3); h.put('statue_broken', -7.8, 6.6, 1.2); }, [-1, -7, 0]),
    E: cave('Lichtschacht', 12, () => oval(13, 11), (h) => { druse(h, -6.6, -6, 1.8, true); druse(h, 3.4, -8, 1.5, true); h.put('monolith', 8, -4.6, -0.6); h.put('fern', 5, 4.6); h.put('fern', -7.6, 3.4); h.light(0, -2, '#ffd58a', 24, 14, 5); }, undefined, G.moss),
  },
};

// ------------------------------------------------------------ Gift für unseren Brunnen
const vat = (name: string, r: number, dress: (h: Hall) => void, floor: (h: Hall) => void, mark?: [number, number, number?]) => hall(name, r, r, { ground: G.stone, form: () => ngon(6, r, Math.PI / 6), floor, dress, ...(mark ? { mark } : {}) });
const poison: Drawn = {
  look: {
    land: SOLID.wall, half: 4.4, way: G.stone, trail: G.corrupted,
    // Unter der Wabe liegt der große Kessel, in den alle Rohre laufen
    scape(c) { mass(c, oval(20, 18), { x: 56, z: 95 }, 22, SOLID.water, 0.6); mass(c, oval(5, 5), { x: 56, z: 96 }, 7, SOLID.ruin, 0.3); },
    props(c) { plant(c, 'bath_stove', 56, 96, Math.PI / 4, { scale: 2.6 }); for (const [x, z, r] of [[48, 88, 0.8], [66, 88, -0.8], [44, 100, 1.4]] as const) plant(c, 'pipes', x, z, r, { scale: 1.8 }); c.light(56, 98, '#d24bd8', 26, 20, 2); },
  },
  rooms: {
    S: vat('Kohlenrampe', 11, (h) => { h.put('charcoal_kiln', -5, -4.6, 0.5, { scale: 0.9 }); h.put('blocks', -7.4, 1.6, 0.8); h.put('sacks', -5, 5.6, 0.4); }, (h) => h.disc(G.ash, 5.6, 0, 0, 1)),
    A: vat('Kräuterkammer', 15, (h) => { h.put('net_rack', -8.4, -6.4, 0.9); h.put('net_rack', 3.4, -11, 0); h.put('table', -10.4, 1, 1.5); h.put('mushroom_glow', -9.4, 5, 0, { scale: 1.3 }); h.put('mushroom_glow', -7.6, 7.2, 0, { scale: 0.9 }); h.put('mushroom_glow', 7.8, -8.8, 0, { scale: 1.1 }); h.put('urn', -5, -9.6); h.put('sacks', 9.4, 5.2, 0.6); }, (h) => h.disc(G.moss, 7.4, 0, 0, 1), [-2.4, -7.6, 0.3]),
    B: vat('Der Sudraum', 14, (h) => { h.put('bath_stove', -5.4, -8.6, 0.4, { scale: 1.3 }); h.put('bath_stove', 5, -8.8, -0.3, { scale: 1.2, variant: 1 }); h.put('pipes', 0, -11, 0, { scale: 1.3 }); h.put('barrel', -10.4, -1.6); h.put('barrel', -10, 0.4, 1); h.put('barrel', 10.2, -1.4); h.put('firewood', 9.6, 3, 1.3); }, (h) => { h.hoop(G.corrupted, 6, 0.8); }),
    C: vat('Abfüllstube', 15, (h) => { for (const [x, z, r] of [[-9, -5.4, 1], [-4.6, -9.6, 0.3], [6, -9.4, -0.3]] as const) { h.put('table', x, z, r); h.put('urn', x + 1.4, z - 1.2); h.put('urn', x - 1.3, z - 1); } h.put('archive_shelf', 10, -6.4, -0.8); h.put('crate', 10.8, 2.4, 0.4); h.put('crate', 9.6, 4.4, 1); }, (h) => h.stripes(G.corrupted, 'z', 7, 0.5), [1.2, -7.4, 0]),
    D: vat('Das Giftlager', 15, (h) => { for (let i = 0; i < 5; i++) h.put('barrel', -9.4 + (i % 2) * 1.1, -5 + i * 1.6, i, { scale: 1.15 }); h.put('cart', 8.6, -6.4, -0.6); h.put('skull_pile', 10.6, 0.4); h.put('statue', 4.6, -10.6, -0.2); h.put('barrel', 6.4, 8.4); h.put('barrel', 7.8, 7.4, 1); }, (h) => { h.disc(G.corrupted, 6, 0, -5, 1.2); }, [-1, -7.6, 0]),
    E: vat('Brunnenschacht', 13, (h) => { h.put('well', -3.6, -6.8, 0, { scale: 1.4 }); h.put('statue', 5.4, -7.4, -0.4); h.put('lantern', -8, -2.4); h.put('rubble', 8.4, 2.6); }, (h) => h.disc(G.shallow, 3.6, -3.6, -5.6, 0.5)),
  },
};

// ------------------------------------------------------------ Gebete um die Nacht
/** Bänke in zwei Blöcken mit Mittelgang quer im Schiff (Blick zum Chor im Osten) */
const pews = (h: Hall, xs: number[], zs: number[]) => { for (const x of xs) for (const z of zs) h.put('garden_bench', x, z, Math.PI / 2, { variant: Math.abs(Math.round(x)) % 3 }); };
const altars: Drawn = {
  look: { land: SOLID.wall, half: 3.8, way: G.tile, trail: G.moss, wayside(s, _l, i, side, half) { s.put(i % 2 ? 'candles' : 'pillar', side * (half - 0.7), 0, 0, i % 4 === 1 ? DARK : { scale: 0.9 }); } },
  rooms: {
    S: hall('Vorhalle der Kapelle', 9, 10, { ground: G.stone, floor(h) { h.rug(G.tile, 9, 2.4); }, dress(h) { h.put('statue', -5.4, -7, 0.3, { scale: 1.1 }); h.put('statue', 5, -7.4, -0.2, { scale: 1.1 }); h.put('candle_wall', -7.4, 5.8, 1.6); h.put('urn', 2, -8.4); } }),
    A: hall('Das Langhaus', 16, 11.5, { ground: G.tile, mark: [2, -7.4, 0], floor(h) { h.rug(G.corrupted, 16, 2); for (const z of [-5.4, 5.6]) h.rug(G.wood, 13, 2.2, 0, z); }, dress(h) { for (const x of [-12.6, -7, 7.6, 13]) { h.put('pillar', x, -9.6, 0, { scale: 1.1 }); h.put('pillar', x, 9.4, 0, { scale: 1.1 }); } pews(h, [-10, -6.6, -3.2, 10.6], [5.6]); pews(h, [-10, -6.6, 10.4], [-5.2]); h.put('candle_wall', -3.4, -10.2); } }),
    B: hall('Die Vierung', 13, 13, { ground: G.tile, cut: 4, floor(h) { h.disc(G.corrupted, 8.4); h.hoop(G.tile, 6.4, 0.7); h.rug(G.tile, 0.9, 6); h.rug(G.tile, 6, 0.9); h.light(0, 0, '#d24bd8', 18, 14, 6); }, dress(h) { for (const x of [-1, 1]) for (const z of [-1, 1]) h.put('pillar', x * 9, z * 9, 0, { scale: 1.4 }); h.put('banner', -6, -11.6); h.put('banner', 6, -11.6); h.put('candles', -7.4, -6.4); h.put('candles', 7.4, -6.6, 0, DARK); } }),
    C: hall('Der Nordflügel', 13, 12, { ground: G.stone, form: () => join(box(13, 9, 0, 3), oval(9, 12)), mark: [0, -6.6, 0], floor(h) { h.rug(G.tile, 2, 12); }, dress(h) { h.put('statue_giant', -9, -1.8, 0.8, { scale: 0.7 }); h.put('bell_rope', 5.6, -7, 0); h.put('bell_frame', 8.8, -2, -0.5, { scale: 0.9 }); h.put('candle_wall', -5, -8.6, 0.4); pews(h, [-10, 9.6], [8]); } }),
    // Der Chor: halbrund, darin der Hochaltar unter dem schwarzen Fenster
    D: hall('Der Hohe Chor', 16, 14, { ground: G.tile, form: () => join(box(16, 7, 0, 6), oval(16, 14)), mark: [0, -7.6, 0], floor(h) { h.disc(G.corrupted, 9.6, 0, -2); for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * 0.36; h.rug(G.tile, 0.5, 0.5, exact.sin(a) * 7.6, -2 + exact.cos(a) * 7.6); } h.rug(G.wood, 16, 1.6, 0, 8); h.light(0, -12, '#d24bd8', 24, 14, 5); }, dress(h) { h.put('eclipse_shard', 0, -12, 0, { scale: 1.5 }); for (const x of [-1, 1]) { h.put('statue', x * 5.6, -10.4, -x * 0.4, { scale: 1.25 }); h.put('pillar', x * 9.4, -7.6, 0, { scale: 1.3 }); h.put('candle_wall', x * 12.6, -3.6, -x * 1.1); h.put('banner', x * 3, -12.4); h.put('garden_bench', x * 12.4, 4, -x * Math.PI / 2); } } }),
    E: hall('Kreuzhof der Nonnen', 11, 10, { ground: G.moss, floor(h) { h.rug(G.stone, 11, 1.8); h.rug(G.stone, 1.8, 10); }, dress(h) { for (const [x, z] of [[-7, -6], [-4, -6.4], [6.8, -6], [-7.4, 5]] as const) h.put('gravestone', x, z, 0, { variant: Math.abs(Math.round(x)) % 4 }); h.put('tree_dead', 4, -7.4); h.put('lantern', -2.8, -3.4); h.put('well', 6.6, 5); } }),
    F: hall('Der Südflügel', 9.5, 9, { ground: G.stone, form: () => join(box(9.5, 6, 0, -3), oval(7, 9)), floor(h) { h.rug(G.tile, 1.8, 9); }, dress(h) { h.put('coffin', -6.6, -1.6, 0.2); h.put('coffin', 6.4, -2.4, -0.3, { variant: 2 }); h.put('candles', -5, -5.4); h.put('statue_broken', 3.4, 6, 2); } }),
  },
};

// ------------------------------------------------------------ Der Schwarze Ritter
/** Schranken und Tribünen rund um die Bahn */
const lists = (h: Hall, rails: number[]) => { for (const x of rails) h.put('fence', x, 0, 0, { scale: 1.1 }); };
const knight: Drawn = {
  look: { land: SOLID.ruin, half: 3.8, way: G.dirt, trail: G.field, wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('banner', side * (half - 0.3), 0, side * -0.4); } },
  rooms: {
    S: hall('Knappenlager', 9, 8, { ground: G.dirt, cut: 2, floor(h) { h.disc(G.moss, 4.4, 0, 0, 1); }, dress(h) { h.put('tent', -5, -4.4, 0.7, { scale: 0.85 }); h.put('weapon_rack', 1, -6.2); h.put('barrel', -6.6, 3); } }),
    A: hall('Der Übungshof', 13, 11, { ground: G.dirt, cut: 3, floor(h) { h.disc(G.field, 6.4, 0, 0, 1); }, dress(h) { for (const x of [-9, -4.4, 4.6, 9]) h.put('weapon_rack', x, -9, 0, { variant: Math.abs(Math.round(x)) % 3 }); h.put('haystack', -10.4, 2.6, 0.3, { scale: 0.8 }); h.put('stump', 9.6, 3.4); h.put('stump', 8, 5.6); h.put('tent', -9.6, -4.4, 1.1, { scale: 0.9 }); h.put('tent', 10.2, -4, -1, { scale: 0.9, variant: 2 }); } }),
    // Grab der Schülerin am Rand des Vorplatzes; hier hat der Ritter damals gewonnen
    B: hall('Das Feld der Banner', 15, 12, { ground: G.field, cut: 3, floor(h) { h.rug(G.dirt, 3.4, 12); h.rug(G.dirt, 15, 1.6); }, dress(h) { for (const x of [-12, -8, 8, 12]) { h.put('banner', x, -10, 0); h.put('banner_torn', x, 6, 0.2); } h.put('gravestone', -5, -8, 0.1, { scale: 1.4 }); h.put('candles', -3.8, -7.2); h.put('cart', 11.2, -3.2, 0.5); h.put('skull_pile', 9.4, 3); } }),
    C: hall('Tor der Herausforderer', 9.5, 8, { ground: G.stone, floor(h) { h.rug(G.dirt, 3, 8); }, dress(h) { for (const x of [-1, 1]) { h.put('statue', x * 6, -5, -x * 0.3, { scale: 1.25 }); h.put('brazier', x * 6.6, 3.6, 0, x > 0 ? DARK : {}); } } }),
    X: hall('Die Turnierbahn', 24, 16, { ground: G.dirt, cut: 6, floor(h) { h.rug(G.field, 20, 11, 0, 0, 0, 4); h.rug(G.dirt, 18, 0.9, 0, -4); h.rug(G.dirt, 18, 0.9, 0, 4); }, dress(h) { lists(h, [-16.4, -12.4, 12.4, 16.4]); for (let x = -13.5; x <= 13.5; x += 4.5) h.put('garden_bench', x, -13.8, 0, { variant: Math.abs(Math.round(x)) % 3, scale: 1.2 }); h.put('long_table', 0, -11.6, 0); h.put('statue_giant', -18.4, -8.6, 0.8, { scale: 0.85 }); h.put('statue_giant', 18, -9.4, -0.7, { scale: 0.85, variant: 1 }); for (const x of [-20.4, -6.8, 6.8, 20.4]) h.put('banner', x, -14.8); h.put('tent', -19, 7.4, 1.4); h.put('weapon_rack', 18.6, 4.6, -1.4); h.put('brazier', -9, -10.4); h.put('brazier', 9, -10.4); } }),
  },
};

// ------------------------------------------------------------ Der Nachtprediger
const PULPIT = { x: 38, z: 38 };
/** Rang des Runds: ein Bogen um die Kanzel, die Bänke folgen ihm */
const tier = (name: string, rx: number, rz: number, half: number, span: number, extra: (h: Hall) => void) => {
  const fx = PULPIT.x - rx, fz = PULPIT.z - rz, rad = exact.hypot(fx, fz), mid = exact.atan2(-fx, -fz);
  return hall(name, 13, 13, { ground: G.dirt, form: () => crescent(fx, fz, half, span), floor(h) { for (const k of [-1, 1]) for (let a = -span; a <= span; a += 0.02) h.rug(G.wood, 0.9, 0.9, fx + exact.sin(mid + a) * (rad + k * half * 0.78), fz + exact.cos(mid + a) * (rad + k * half * 0.78)); },
    dress(h) { for (const k of [-0.8, 0.8]) for (let a = -span + 2.4 / rad; a < span - 1 / rad; a += 3.4 / rad) if (h.x.rng.chance(0.85)) h.put('garden_bench', fx + exact.sin(mid + a) * (rad + k * half), fz + exact.cos(mid + a) * (rad + k * half), mid + a + Math.PI, { variant: Math.round(a * 20 + 40) % 3 }, true); extra(h); } });
};
const preacher: Drawn = {
  look: { land: SOLID.cliff, half: 3, way: G.stone, trail: G.corrupted, wayside(s, _l, i, side, half) { if (i % 2) s.put('candles', side * (half - 0.4), 0, 0, i % 4 === 1 ? {} : DARK); } },
  rooms: {
    S: hall('Vor dem Rund', 10, 9, { ground: G.stone, form: () => oval(10, 9), dress(h) { h.put('banner', -5.4, -5.4, 0.6); h.put('banner', 3, -7, 0); h.put('chalk_wall', -7.4, 0.4, 1.4); h.put('lantern', 6.4, -4); } }),
    A: tier('Der oberste Rang', 121, 80, 8, 0.21, (h) => { h.put('statue', 4, -10.4, -0.4, { scale: 1.1 }); h.put('brazier', -5.8, 9.6); h.put('banner_torn', 9, -7, -0.6); }),
    B: tier('Der mittlere Rang', 87, 94, 7.6, 0.25, (h) => { h.put('monolith', -9.6, 6, 0.8); h.put('brazier', 8.6, -9); h.put('candle_wall', -12, 9.6, 1); }),
    C: tier('Der Rang der Getreuen', 79, 55, 7.6, 0.42, (h) => { h.put('statue_broken', 6.6, -9.4, -0.6); h.put('rift', 7.6, 8.4, 0, { scale: 0.7 }); h.put('banner', -2, -13, 0.4); h.put('chalk_wall', 3, -12.6, 0); }),
    X: hall('Die Kanzel der Nacht', 17, 17, { ground: G.stone, form: () => oval(17, 17), floor(h) { h.hoop(G.corrupted, 12.4, 1.3); h.hoop(G.corrupted, 8, 0.9); h.disc(G.corrupted, 4.4); }, dress(h) { h.put('plinth', -7.6, -7.6, Math.PI / 4, { scale: 1.6 }); h.put('lectern', -5.6, -5.6, Math.PI / 4, { scale: 1.4 }); h.put('eclipse_shard', -10.4, -10.4, Math.PI / 4, { scale: 2 }); for (const [x, z] of [[-12.6, -6], [-6, -12.6]] as const) h.put('statue_giant', x, z, Math.PI / 4, { scale: 0.7, variant: x < -10 ? 0 : 1 }); for (const [x, z] of [[-14, 0.6], [0.6, -14]] as const) h.put('banner', x, z, Math.PI / 4); h.put('brazier', -12, 5); h.put('brazier', 5, -12); for (const a of [0.2, 0.6, 1, 1.4]) h.put('garden_bench', exact.sin(a) * 14, exact.cos(a) * 14, a + Math.PI); } }),
  },
};

// ------------------------------------------------------------ Der Schleicher
/** Flaches Dach: Dachhaut, First, Schornsteine */
const roof = (name: string, w: number, d: number, along: 'x' | 'z', dress: (h: Hall) => void, ground: number = G.slab) => hall(name, w, d, { ground, floor(h) { h.stripes(G.wood, along, 3.2, 0.35); if (along === 'x') h.rug(G.stone, w, 0.8); else h.rug(G.stone, 0.8, d); }, dress });
const chimney = (h: Hall, x: number, z: number, k = 1) => { h.put('hearth', x, z, 0, { scale: k * 0.8 }); };
const prowler: Drawn = {
  look: {
    land: SOLID.void, isles: true, half: 2.1, way: G.wood, hem: G.stone,
    wayside(s, _l, i, side, half) { if (i % 4 === 1 && side > 0) s.put('lantern', side * (half - 0.2), 0, 0, { inSolid: true }); },
  },
  rooms: {
    S: roof('Dachluke', 8, 7, 'x', (h) => { h.put('cellar_door', -4, -3.6, 0.4); h.put('crate', 4.6, -4.8, 0.3); h.put('lantern', 1.8, -5.6); }, G.wood),
    A: roof('Dach der Wäscherei', 11, 9, 'z', (h) => { h.put('laundry', -5.4, -5.4, 0.1); h.put('laundry', 4.4, -5.8, -0.1); h.put('cloth_line', -7.6, 3.6, 1.2); h.put('bath_tub', 8, 1.4); chimney(h, 0, -7.4); }),
    B: roof('Speicherdach', 12, 11, 'x', (h) => { for (const [x, z, k] of [[-9, -8, 1.2], [-7.6, -9, 1], [-9.4, -6, 1], [5.4, -9, 1.2], [7, -8.4, 1], [9.6, 4.4, 1.2], [8.6, 6, 0.9]] as const) h.put('crate', x, z, x, { scale: k }); h.put('sacks', -9.4, 4.6, 1); chimney(h, -1.4, -9.2, 1.1); h.put('mast', 9.4, -3.4, 0, { scale: 0.7 }); }),
    C: roof('Taubenschlag', 9, 8, 'z', (h) => { h.put('beehive', -5.4, -5); h.put('beehive', -3.6, -5.8); h.put('straw_mat', 4.6, -4.6, 0.4); h.put('fence', 6.6, 2.6, 1.5); }, G.wood),
    D: roof('Dach der tausend Schatten', 12, 12, 'x', (h) => { for (const [x, z] of [[-8.6, -8.6], [-1.6, -10], [6.4, -9.2], [-10, -0.6], [-8.6, 7.4], [9.4, -2]] as const) h.put('statue', x, z, 0.8, { scale: 0.95, variant: Math.abs(Math.round(x)) % 3 }); h.put('lantern', 3, -8.6); }, G.tile),
    E: roof('Dachgarten', 9, 8.5, 'x', (h) => { h.put('flower_bed', -5, -5.6, 0, FLAT); h.put('flower_bed', 4.6, 5.4, 0, FLAT); h.put('garden_bench', 3.4, -6.4); h.put('apple_tree', -6, 3.4); }, G.moss),
    X: roof('Hinter Corvins Vorräten', 15, 13, 'z', (h) => { h.put('cart', -9, -8.4, 0.6, { scale: 1.1 }); h.put('crate', -12, -5, 0.4); h.put('crate', -11.4, -3.4, 1, { scale: 0.8 }); h.put('barrel', -6, -10.8); h.put('barrel', -4.8, -11.2, 1); chimney(h, 3.4, -10.8, 1.2); h.put('sail_tent', 9.8, -8, -0.6, { scale: 0.9 }); h.put('skull_pile', 11.8, 1.4); h.put('lantern', -11.4, 6.2); h.put('blind_mirror', 11.6, 6.4, -1.4); }),
  },
};

// ------------------------------------------------------------ Reesas Laternen
const lanterns: Drawn = {
  look: {
    land: SOLID.water, half: 3.6, way: G.tile, trail: G.stone, rail: 0.3,
    scape(c) { for (const [x, z, r] of [[49, 18, 5], [81, 78, 5], [113, 17, 5]] as const) mass(c, oval(r, r * 0.8), { x, z }, r + 3, SOLID.cliff, 0.8); },
    // Auf Steinen im Wasser stehen Gestalten, die zum Gang hinübersehen
    props(c) { plant(c, 'statue_giant', 49, 18, 0, { scale: 0.9 }); plant(c, 'statue_giant', 113, 17, 0.1, { scale: 0.9, variant: 1 }); plant(c, 'pillar_broken', 81, 78, 0, { scale: 1.4 }); },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'lantern' : 'pillar', side * (half - 0.5), 0, side * -Math.PI / 2, i % 2 ? DARK : { scale: 0.85 }); },
  },
  rooms: {
    S: hall('Eingang zum Laternengang', 8, 7, { ground: G.stone, floor(h) { h.rug(G.tile, 8, 1.8); }, dress(h) { h.put('statue', -4, -4.8, 0.2); h.put('brazier', 2.4, -5.2); h.put('urn', -5.6, 4); } }),
    A: hall('Das runde Wasserhaus', 13, 13, { ground: G.tile, form: () => oval(13, 13), mark: [0, -7.6, 0], floor(h) { h.hoop(G.stone, 9, 0.6); for (const x of [-1, 1]) h.disc(G.shallow, 2.6, x * 6, 5.4, 0.4); }, dress(h) { h.ring((i) => (i % 2 ? 'pillar' : null), 16, 11.4, { scale: 0.95 }); h.put('garden_bench', -7.4, -6.4, 0.8); h.put('garden_bench', 7.4, -6.4, -0.8); h.put('reeds', -6, 5.4, 0, FLAT); h.put('reeds', 6.4, 5, 0, FLAT); } }),
    B: hall('Fenster zum See', 9.5, 8, { ground: G.stone, floor(h) { h.stripes(G.tile, 'z', 3.8, 0.7); }, dress(h) { h.row('n', (i) => (i === 1 ? null : 'arch_broken'), 6.4, 1.4); h.put('garden_bench', 0, -5.6); h.put('lantern', -7, 5, 0, DARK); h.put('candles', 6.4, 5); } }),
    C: hall('Halle der Schlafenden Wächter', 13, 11, { ground: G.stone, cut: 2, mark: [0, -6.8, 0], floor(h) { h.rug(G.moss, 13, 1.8); }, dress(h) { for (const x of [-10.4, -6.2, 6.2, 10.4]) { h.put('statue', x, -8.6, 0, { variant: Math.abs(Math.round(x)) % 3 }); h.put('coffin', x, 7, 0, { variant: Math.abs(Math.round(x)) % 3 }); } h.put('candles', -3.4, -9); h.put('candles', 3.4, -9, 0, DARK); } }),
    // Zwei Rundräume, die ineinander gewachsen sind: für jeden der Geschwister einer
    X: hall('Kammer der Zwei Stimmen', 16, 16, { ground: G.tile, form: () => join(at(oval(12, 11.4), 0, -6), at(oval(11, 10.4), 0, 6.4)), mark: [-5.4, -1.4, Math.PI / 4], floor(h) { h.hoop(G.stone, 8, 0.6, 0, -6); h.hoop(G.stone, 7, 0.6, 0, 6.4); h.rug(G.corrupted, 7, 0.5, 2.4, 0.4, 0.8); }, dress(h) { h.put('statue_giant', 0, -13.4, 0, { scale: 0.85 }); h.put('statue_giant', -7.6, 9.8, 1.2, { scale: 0.75, variant: 1 }); h.put('eclipse_shard', 8.4, -9.4, -0.6, { scale: 1.2, light: '#ffd58a' }); h.put('candle_wall', -9.2, -8, 0.9); h.put('lantern', 5, -12, 0, DARK); h.put('lantern', -10, 4, 0, DARK); h.put('garden_bench', 8, 6, -1); h.put('candles', 7.4, 9.6, 0, DARK); } }),
  },
};
export const FREE_2: Record<string, Drawn> = { q_cit_crystals: crystals, q_cit_poison: poison, q_cit_altars: altars, q_cit_knight: knight, q_cit_preacher: preacher, q_cit_prowler: prowler, q_cit_lanterns: lanterns };
