/** Versunkenes Heiligtum, freie Aufträge: Blaue Kluft, Fährkai, Kanzel des Lügners, Muschelbank, Gezeitenrad, Landzunge. */
import { exact as Math } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { sdCircle, sdEllipse } from '../canvas';
import { CAM, F, G, bits, fillAll, hall, hem, join, lay, mass, minus, oct, oval, rect, round, row, wreath, yonder, type Bit, type Place, type Shape } from './sanctum_own';

const HALF = Math.PI / 2, FLAT = { collide: 0 } as const;

// ---------------------------------------------------------------- Die Blaue Kluft: eine Schlucht wie ein Blitz, daneben gähnt der Riss, überall Kristalle
const cleft = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[]) => hall(name, form, G.stone, { rough: 1.2, mark, shape: (x) => { lay(x, oval(x.room.r * 0.8, x.room.r * 0.42, 0.785), G.shallow, 1.6); }, dress: (x) => { bits(x, list); hem(x, 0.9, 3.4, ['rock', 'crystal_blue', 'rock_large', null, 'crystal_blue', 'rock'], { keep: 0.75, scale: 0.8, light: false }); } });
const crystals: Place = {
  green: 0, way: { main: G.stone, inner: G.shallow, half: 3.6, rough: 1.2, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('crystal_blue', side * (half + 1), 0, 0, { inSolid: true, scale: 1.2 + (i % 2) * 0.8 }); } },
  land(c, p) { fillAll(c, () => F.cliff); for (const l of p.links) for (const q of l.pts) mass(c, sdCircle(q.x + 9, q.z - 9, 5), { x: q.x + 9, z: q.z - 9 }, 8, F.void, 1.6); },
  rooms: {
    S: cleft('Rand der Kluft', oval(11, 9, 0.7), undefined, [['weapon_rack', -5, -5.6, 0.2], ['lantern', 3, -7], ['crate', 6.4, -4.6, 0.4], ['sail_tent', -7.6, 0, 0.6, 0.9]]),
    A: cleft('Kammer der Zapfen', join(oval(14, 10, -0.5), oval(8, 8, 0, 3, -4)), [3.4, -7], [['crystal_blue', -8, -5, 0, 2.6], ['crystal_blue', 9.6, -4.6, 1, 2.2], ['crystal_blue', -10, 0, 2, 1.8], ['frozen_traveler', 7, 5, 0.3]]),
    B: cleft('Enge der Kluft', oval(9.6, 7.6, 0.6), undefined, [['frozen_traveler', -4, -4.4, 0.2], ['crystal_blue', 4.4, -4.6, 0, 1.8]]),
    C: cleft('Kammer der Gefrorenen', join(oval(13, 11, 0.4), oval(8, 7, 0, -6, -3)), [-5.4, -5.4], [['frozen_traveler', 0, -9, 0.1], ['frozen_traveler', 4, -8.4, -0.2], ['frozen_traveler', 8.4, -5.4, -0.4], ['crystal_blue', -10, -1, 0, 2.4], ['crystal_blue', 11, -1, 1, 2]]),
    D: cleft('Tiefe der Kluft', oval(9.6, 7.8, -0.4), undefined, [['crystal_blue', -5, -4, 0, 2], ['bones', 4, 3], ['skull_pile', 5.4, -3.4]]),
    E: cleft('Herz der Kluft', join(round(12.6), oval(8, 7, 0, 5, 5)), [-1, -7], [['crystal_blue', -7.6, -7.4, 0, 3.4], ['crystal_blue', 5.6, -9.4, 1, 3], ['crystal_blue', 10.4, -3, 2, 2.2], ['crystal_blue', -11, 1, 0, 1.8], ['ice_spire', -3.6, -11.2, 0, 1.2]]),
    F: cleft('Ausstieg der Kluft', oval(10, 9, 0.3), undefined, [['brazier', -5, -5], ['brazier', 4.4, -6], ['rune_stone', -0.4, -7, 0, 1.3]]),
  },
  end(c) { for (const [x, z, s] of [[86, 28, 3.6], [28, 60, 3], [112, 70, 3.4], [58, 98, 2.8], [98, 112, 3.2], [140, 78, 3], [44, 16, 2.6]] as const) yonder(c, [['crystal_blue', x, z, x, s], ['crystal_blue', x + 3, z + 2, z, s * 0.6, { light: false }], ['rock_large', x - 3, z + 1, 0, 1.2]]); },
};

// ---------------------------------------------------------------- Der Fährkai: ein langer Bohlenweg am Strom, dahinter die Häuser der Fährleute, zuletzt das Floß im Wasser
const quay = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[]) => hall(name, form, G.wood, { rough: 0, mark, dress: (x) => { bits(x, list); hem(x, 0.7, 4.4, ['barrel', 'mooring', null, 'lantern', 'crate'], { keep: 0.6 }); } });
const ferryman: Place = {
  green: 0.35, way: { main: G.wood, half: 5, side: G.moss, rough: 0, halves: { 'C-D': 2.6 } },
  land(c, p) { const way = p.links.filter((l) => l.kind === 'main' && l.b !== p.byKey.D).flatMap((l) => l.pts); fillAll(c, (x, z) => { let d = Infinity, side = 0; for (let i = 0; i < way.length; i += 3) { const q = way[i]!, e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; side = x - q.x + (z - q.z); } } return x > 108 || side > 0 ? F.water : d < 10 ? F.ruin : c.noise(x, z, 14, 49) > 0.45 ? F.forest : F.ruin; }); },
  rooms: {
    S: quay('Stufen zum Fährkai', oct(10), undefined, [['arch', -5.4, -5.4, 0, 1.3], ['mooring', 7, 3], ['net_rack', -7.4, 1, 0.7]]),
    A: quay('Fassplatz', rect(14, 10.6, 0.5), [-2, -7], [['stilt_hut', -10, -7.6, 0.3, 0.9, { inSolid: true }], ['barrel', 5, -8], ['barrel', 6.4, -7.4], ['barrel', 5.8, -9.2], ['fish_rack', 9.4, -5, -0.4], ['cart', -9.4, 3, 0.7]]),
    B: quay('Wartehalle der Reisenden', rect(12, 9, 0.3), undefined, [['sail_tent', -4, -6.8, 0, 1.1], ['garden_bench', 3.4, -6.6, 0], ['garden_bench', 6.4, -5, -0.3], ['bell_rope', 9.4, -2]]),
    C: quay('Anleger der Fähre', rect(13, 11, -0.3), [-5, -6.4], [['smoke_hut', 1, -10.4, 0, 0.9, { inSolid: true }], ['boat', 9.4, 5, 0.5, 1.2], ['gearwork', 7.6, -6, -0.4], ['chain_link', 6, 7, 0.6]]),
    D: hall('Das Floß des Fährmanns', rect(15, 13, 0, 1.6), G.wood, { rough: 0, mark: [-7.4, -6], dress: (x) => { bits(x, [['mast', -2, -9.4, 0, 1.2, { variant: 0 }], ['lantern', 8, -9.6], ['lantern', -11.6, 3], ['skull_pile', 10.4, -6], ['chain_link', -11, -2.4, 0.4], ['crate', 11.6, 1, 0.3]]); for (const [a, b, c1, d] of [[-14, 12.4, 14, 12.4], [14.4, -11, 14.4, 11]] as const) row(x.c, { x: x.room.x + a, z: x.room.z + b }, { x: x.room.x + c1, z: x.room.z + d }, 3.4, ['bridge_rail'], { face: a < 0 ? 0 : HALF, onLane: true }); } }),
    G: hall('Haus der Fährleute', rect(8.4, 7.6, 0.4), G.moss, { rough: 0.4, dress: (x) => { bits(x, [['stilt_hut', -3, -5.4, 0, 0.85], ['firewood', 4.4, -4.6], ['lantern', 6, -2]]); hem(x, 1, 3.6, ['barrel', 'reeds', 'crate', 'fern']); } }),
  },
  end(c) { yonder(c, [['stilt_hut', 66, 34, 0.2, 1], ['stilt_hut', 20, 66, 0.3, 1.1], ['smoke_hut', 60, 24], ['boat', 116, 82, 0.4, 1.3], ['boat', 78, 96, 1.4, 1.2], ['buoy', 104, 100, 0, 1.3], ['buoy', 58, 108], ['mooring', 118, 48], ['mooring', 150, 66], ['sea_stack', 140, 104], ['kelp', 90, 84, 0, 1.4, FLAT], ['jetty', 62, 96, 0.6]]); },
};

// ---------------------------------------------------------------- Die Kanzel des Lügners: ein Halbrund aus Bänken, danach die Gruft, in der er sich versteckt
const pews = (r0: number, rows: number): Bit[] => { const out: Bit[] = []; for (let k = 0; k < rows; k++) { const r = r0 + k * 2.6, n = Math.round(r * 0.9); for (let i = 0; i <= n; i++) { const a = CAM - 1.15 + (2.3 * i) / n; if (Math.abs(a - CAM) < 0.18) continue; out.push(['garden_bench', Math.sin(a) * r, Math.cos(a) * r, a - CAM + Math.PI, 0.95]); } } return out; };
const vault = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[]) => hall(name, form, G.stone, { rough: 0.2, rim: { fill: F.wall, w: 2.8, gaps: 0.05, all: true }, mark, shape: (x) => lay(x, round(x.room.r * 0.5), G.tile, 0.4), dress: (x) => { bits(x, list); hem(x, 1, 4.6, ['pillar_broken', 'candles', 'urn', 'vines', null], { keep: 0.65 }); } });
const liar: Place = {
  green: 0.3, way: { main: G.stone, inner: G.tile, half: 3.8, side: G.moss, rough: 0.3 },
  land(c) { fillAll(c, (x, z) => { const d = Math.hypot(x - 80, z - 106); return d < 27 && x + z > 170 ? F.ruin : x > 70 && z > 60 ? F.water : F.wall; }); mass(c, sdEllipse(104, 74, 22, 9, 0.4), { x: 104, z: 74 }, 30, F.water, 2); },
  rooms: {
    S: vault('Pforte der Gläubigen', oct(10), undefined, [['banner', -4, -7.4], ['banner', 4, -7.4], ['lantern', 7.6, -3]]),
    A: hall('Kanzel über den Bänken', round(16.5), G.stone, { rough: 0.2, rim: { fill: F.wall, w: 2, gaps: 0.3 }, mark: [-3.4, -8.4], shape: (x) => { for (const r of [15, 12.4, 9.8]) lay(x, minus(round(r), round(r - 1.1)), G.moss, 0); lay(x, round(6.6), G.tile, 0.2); },
      dress: (x) => { bits(x, [['stairs', -7.8, -7.8, 0, 1.2, { collide: 1.4 }], ['lectern', -5.6, -5.4, 0, 1.5], ['banner', -10.4, -5], ['banner', -5, -10.4], ['brazier', -11.6, -1], ['brazier', -1, -11.8], ...pews(8.6, 3)]); } }),
    B: vault('Gang der Beichte', rect(11, 9), undefined, [['bookshelf', -5, -7, 0], ['candle_wall', 0, -7.4], ['bookshelf', 5, -7, 0]]),
    C: vault('Kammer der Drei Masken', rect(12.6, 12, 0, 4), [-4.6, -6.6], [['statue', 3.4, -9.4, 0, 1.4], ['statue', 7.4, -8, -0.1, 1.4], ['statue', -9.6, -5, 0.2, 1.4], ['table', 8.4, 1, -0.5]]),
    D: vault('Gruft des falschen Priesters', join(round(14), rect(9, 6, 0, 0, 7, 0)), [-4, -7.4], [['altar', 2, -9.4, 0, 1.4], ['candles', -0.4, -9.8], ['candles', 4.6, -9], ['coffin', 9.6, -7, -0.4], ['coffin', -10, -4.4, 0.5], ['statue_broken', -8, -9.4, 0.1, 1.4], ['crate', 11.6, -1], ['urn', 12, 1.4]]),
    G: vault('Opferstock', round(8.5), undefined, [['table', -3.4, -5, 0.1], ['urn', -1, -6], ['urn', 0.4, -6.2], ['crate', 4.6, -4.4, 0.3]]),
  },
};

// ---------------------------------------------------------------- Die Muschelbank: eine einzige weite Bucht mit Prielen und Sandbänken, kaum ein Weg, nur Fläche
const sands = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[], pond: Shape) => hall(name, form, G.dirt, { rough: 2.4, mark, shape: (x) => lay(x, pond, G.shallow, 1.8), dress: (x) => { bits(x, list); hem(x, 1.2, 3.6, ['shells', 'reeds', 'driftwood', 'rock', 'kelp', 'coral'], { keep: 0.75 }); } });
const heap = (x: number, z: number, s = 1): Bit[] => [['giant_clam', x, z, 0, 1.6 * s], ['giant_clam', x + 2.7 * s, z + 0.5, 0.4, 0.9 * s, { variant: 1 }], ['shells', x + 1, z + 2 * s, 0, 1.1, FLAT]];
const shell: Place = {
  green: 0.45, way: { main: G.dirt, side: G.shallow, half: 11, rough: 2.4, halves: { 'S-A': 7, 'B-C': 7 } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 20, 50) > 0.68 ? F.cliff : F.water)); },
  rooms: {
    S: sands('Rand der Muschelbank', oval(11.6, 10, 0.4), undefined, [['anchor', -5.4, -5, 0.3], ['driftwood', 5, -6, 0.4], ['boat', -7.6, 2, 0.8]], oval(5, 3, 0, 5, 4)),
    A: sands('Mulde des Muschelriesen', oval(17, 14, 0.4), [-2.4, -8], [['giant_ribs', 7.4, -9, 0.2, 1.7], ...heap(-10, -5), ...heap(-7, 8, 0.8), ['skull_pile', 11, 4]], oval(9, 6, 0.4, 5, 6)),
    B: sands('Priel der Krebse', oval(18, 15, -0.3), [6.4, -8.4], [...heap(-9, -8, 1.2), ...heap(12, -4), ['sea_stack', -2, -12.4, 0, 1.2], ['ship_rib', 12, 6, 0.6], ['ship_rib', 9.4, 9, 0.8]], oval(12, 4, -0.7, -3, 6)),
    C: sands('Rinne am Riff', oval(16.6, 15, 0.2), [-6, -8.4], [...heap(3.4, -12, 1.4), ...heap(11.6, -6, 1.1), ['sea_stack', -12, -6, 0, 1.3], ['coral', 8, -9, 0, 1.8], ['mast', 12, 3, 0.4, 1, { variant: 1 }]], oval(12, 5, 0.8, 2, 4)),
    G: sands('Sandbank der Möwen', oval(9.4, 8, 0.3), undefined, [['rock_large', -4, -4.4], ['bones', 3, -5]], oval(3, 2, 0, 3, 3)),
    H: sands('Sandbank der Austern', oval(9.4, 8, -0.3), undefined, [...heap(-4, -4.6, 0.8), ['fish_rack', 4.4, -4.4, -0.3]], oval(3, 2, 0, -3, 3)),
  },
  end(c) { yonder(c, [['giant_ribs', 26, 40, 0.6, 2.2], ['sea_stack', 80, 24, 0, 1.6], ['sea_stack', 74, 108, 0, 1.4], ['sea_stack', 132, 96, 0, 1.6], ['ship_stern', 120, 106, 0.4, 1.1], ['coral', 30, 112, 0, 2, FLAT], ['coral', 146, 22, 0, 2, FLAT]]); },
};

// ---------------------------------------------------------------- Das Gezeitenrad: ein großer steinerner Reif im seichten Wasser, durch dessen Speichen und Nabe der Weg führt
const WHEEL = { x: 78, z: 74 };
const visit: Place = {
  green: 0.3, way: { main: G.tile, side: G.stone, half: 3.4, rough: 0, edge: (s, _l, i, side, half) => { s.put(i % 2 ? 'rune_stone' : 'candles', side * (half + 0.4), 0, -side * HALF, { inSolid: true, scale: 0.9 }); } },
  land(c) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 4 + c.noise(x, z, 12, 51) * 7 ? F.cliff : F.water)); },
  rooms: {
    S: hall('Ufer am Gezeitenrad', oct(10), G.moss, { rough: 0.4, dress: (x) => { bits(x, [['table', -5, -5, 0.4], ['book_pile', -3, -6.4], ['lantern', 3.4, -6.6], ['sail_tent', 6.6, -2, -0.6, 0.9]]); hem(x, 1, 3.6, ['reeds', 'fern', 'rock', 'vines']); } }),
    A: hall('Stunde der Ebbe', round(12), G.stone, { rough: 0.1, mark: [-2, -6.6], shape: (x) => { lay(x, minus(round(12), round(10.6)), G.tile, 0); lay(x, minus(round(7), round(6)), G.shallow, 0); }, dress: (x) => { bits(x, [['obelisk', 4.6, -8, 0, 1.5], ['lectern', -6.4, -5, 0.3]]); wreath(x, 10.4, 12, ['rune_stone', null], { scale: 1.2 }); } }),
    B: hall('Nabe des Gezeitenrads', round(13), G.tile, { rough: 0, mark: [5.4, -5.4], shape: (x) => { for (const r of [12, 8.6, 5.2]) lay(x, minus(round(r), round(r - 0.9)), G.shallow, 0); }, dress: (x) => { bits(x, [['monolith', -5.6, -8.4, 0, 1.5], ['crystal_blue', -8.4, -5.4, 0, 1.2], ['chain_pillar', 0.6, -10.6]]); wreath(x, 11.4, 16, ['rune_stone', 'candles'], { scale: 1.1 }); } }),
    C: hall('Stunde der Flut', round(12), G.shallow, { rough: 0.1, mark: [-4.6, -5.6], shape: (x) => { lay(x, minus(round(12), round(10.6)), G.tile, 0); lay(x, round(6), G.stone, 0.2); }, dress: (x) => { bits(x, [['obelisk', 2.4, -8.8, 0, 1.6], ['coral', 7.4, -6, 0, 1.4], ['coral', -8.6, -2, 0, 1.2]]); wreath(x, 10.4, 12, ['rune_stone', null], { scale: 1.2, off: 0.2 }); } }),
    D: hall('Stunde der Heimkehr', round(11), G.stone, { rough: 0.1, shape: (x) => lay(x, minus(round(11), round(9.8)), G.tile, 0), dress: (x) => { bits(x, [['arch', -5, -6, 0, 1.4], ['brazier', 2.6, -7.8], ['brazier', -8.4, 0]]); wreath(x, 9.4, 10, ['rune_stone', null]); } }),
    G: hall('Stunde der Stille', round(8.5), G.stone, { rough: 0.1, shape: (x) => lay(x, minus(round(8.5), round(7.4)), G.tile, 0), dress: (x) => { bits(x, [['statue', -3, -5.6, 0, 1.3]]); wreath(x, 7, 9, ['rune_stone', 'urn']); } }),
  },
  end(c) { // der Reif selbst, vom Wasser überspült
    for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU, r = 46, x = WHEEL.x + Math.sin(a) * r, z = WHEEL.z + Math.cos(a) * r; if (!c.solid[c.idx(x, z)]) continue; yonder(c, [[i % 4 === 0 ? 'pillar' : i % 4 === 2 ? 'pillar_broken' : 'rune_stone', x, z, 0, i % 4 ? 1.1 : 1.4]]); }
    for (const a of [0.8, 2.4, 3.9, 5.5]) for (let r = 18; r < 44; r += 6) yonder(c, [['pillar_broken', WHEEL.x + Math.sin(a) * r, WHEEL.z + Math.cos(a) * r, 0, 1]]);
  },
};

// ---------------------------------------------------------------- Die Landzunge: ein schmaler Haken aus Sand im offenen Wasser, an der Spitze die große Feuerschale
const spit = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[]) => hall(name, form, G.dirt, { rough: 1.4, mark, shape: (x) => lay(x, round(x.room.r * 0.5), G.moss, 2), dress: (x) => { bits(x, list); hem(x, 1, 3, ['reeds', 'driftwood', 'rock', 'reeds', 'shells'], { keep: 0.8 }); } });
const boat: Place = {
  green: 0.5, way: { main: G.dirt, half: 3.6, rough: 1.2, edge: (s, _l, i, side, half) => { if ((i + side) % 2) s.put('reeds', side * (half + 0.4), 0, 0, { inSolid: true }); } },
  land(c) { fillAll(c, (x, z) => (x < 7 + c.noise(x, z, 12, 52) * 9 ? F.cliff : F.water)); },
  rooms: {
    S: spit('Ansatz der Landzunge', oval(10.6, 9, 0.5), undefined, [['stilt_hut', -4.4, -6, 0.2, 0.85], ['net_rack', 5, -5.6, -0.3], ['boat', 7, 1, 0.9]]),
    A: spit('Lagerplatz im Schilf', oval(12, 9.6, 0.1), [2.4, -5.6], [['smoke_hut', -5, -6.6, 0.1, 0.9], ['firewood', 7, -4.6, -0.3], ['firewood', 8.6, -3, -0.6]]),
    B: spit('Schmale Stelle', oval(9.4, 7, 0), undefined, [['ship_rib', -5, -3.6, 0.3], ['buoy', 5.4, -4]]),
    C: spit('Wrack am Haken', oval(9.6, 12, 0.2), [-4.6, -5], [['ship_stern', 3.6, -9.4, -0.2, 0.9, { inSolid: true }], ['firewood', 6.4, -3], ['barrel', 7.4, -1], ['driftwood', -6.6, 3, 0.8]]),
    D: hall('Feuerplatz an der Spitze', round(16), G.dirt, { rough: 1, mark: [0, -1], shape: (x) => { lay(x, round(12.4), G.stone, 0.8); lay(x, minus(round(9.4), round(8)), G.moss, 0.3); lay(x, round(3.6), G.tile, 0.2); }, dress: (x) => { bits(x, [['mast', -9, -7.6, 0.2, 1.1, { variant: 1 }], ['mooring', 13, 3], ['mooring', 13, 6], ['garden_bench', -11, 2, 0.8], ['firewood', -6, -11, 0.1]]); wreath(x, 11.6, 14, ['rock_large', 'rune_stone', null], { scale: 0.8, gap: 0.45 }); hem(x, 1, 4, ['reeds', 'rock', 'driftwood'], { keep: 0.6 }); } }),
  },
  end(c) { yonder(c, [['jetty', 122, 104, HALF - CAM, 1.2], ['jetty', 122, 108.6, HALF - CAM, 1.2], ['boat', 130, 106, 0.6, 1.4], ['buoy', 60, 70, 0, 1.4], ['buoy', 82, 60], ['sea_stack', 30, 92, 0, 1.5], ['sea_stack', 48, 112, 0, 1.2], ['buoy', 136, 26], ['pillar', 40, 64], ['pillar_broken', 46, 68], ['arch_broken', 62, 96, 0.3, 1.4]]); },
};
export const FREE2: Record<string, Place> = { q_sanctum_crystals: crystals, q_sanctum_ferryman: ferryman, q_sanctum_liar: liar, q_sanctum_shell: shell, q_sanctum_visit: visit, q_sanctum_boat: boat };
